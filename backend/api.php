<?php
require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

global $pdo;
$pdo = getPDO();

$script = $_SERVER['SCRIPT_NAME'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = substr($uri, strlen($script));
$path = trim($path, '/');
$segments = array_filter(explode('/', $path), fn($segment) => strlen($segment) > 0);
$segments = array_values($segments);

$resource = $segments[0] ?? '';
$action = $segments[1] ?? null;
$id = $segments[1] ?? null;

function respond($data, int $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function errorResponse(string $message, int $status = 400) {
    respond(['error' => $message], $status);
}

function requestBody(): array {
    $body = file_get_contents('php://input');
    if (!$body) {
        return [];
    }
    $decoded = json_decode($body, true);
    return is_array($decoded) ? $decoded : [];
}

switch ($resource) {
    case 'users':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $user = getUserById($pdo, $action);
                if (!$user) {
                    errorResponse('User not found', 404);
                }
                respond($user);
            }
            respond(getAllUsers($pdo));
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid user data', 400);
                }
                if (!updateUser($pdo, $action, $body)) {
                    errorResponse('User not found or invalid data', 404);
                }
                respond(getUserById($pdo, $action));
            }

            $name = trim($body['name'] ?? '');
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$name || !$email || !$password) {
                errorResponse('Name, email, and password are required to create a user', 400);
            }
            $user = createUser(
                $pdo,
                $name,
                $email,
                $password,
                $body['role'] ?? 'User',
                $body['officeId'] ?? null,
                $body['teamId'] ?? null,
                $body['agentId'] ?? null,
                $body['status'] ?? 'active',
                $body['kycStatus'] ?? 'Pending',
                $body['kycNotes'] ?? null,
                $body['balances'] ?? [],
                $body['phone'] ?? null,
                $body['country'] ?? null,
                $body['language'] ?? null,
                $body['funnel'] ?? null,
                $body['affiliate'] ?? null,
                $body['registeredDate'] ?? null,
                $body['lastContactedAt'] ?? null,
                $body['loginLink'] ?? ''
            );
            respond($user, 201);
        }

        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteUser($pdo, $action)) {
                errorResponse('User not found', 404);
            }
            respond(['success' => true]);
        }

        errorResponse('Method not allowed', 405);
        break;

    case 'crypto-data':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getCryptoData($pdo));
        break;

    case 'transaction-data':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $userId = $_GET['userId'] ?? '';
            respond(getTransactionData($pdo, $userId));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!updateTransaction($pdo, $action, $body)) {
                    errorResponse('Transaction not found or invalid data', 404);
                }
                respond(['success' => true]);
            }
            $userId = trim($body['userId'] ?? '');
            if (!$userId) {
                errorResponse('userId is required', 400);
            }
            $txn = createManualTransaction($pdo, $userId, $body);
            respond($txn, 201);
        }
        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteTransaction($pdo, $action)) {
                errorResponse('Transaction not found', 404);
            }
            respond(['success' => true]);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'card-data':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getCardData($pdo));
        break;

    case 'cards':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $card = getCardById($pdo, $action);
                if (!$card) {
                    errorResponse('Card not found', 404);
                }
                respond($card);
            }
            respond(getCardData($pdo));
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid card data', 400);
                }
                if (!updateCard($pdo, $action, $body)) {
                    errorResponse('Card not found or invalid data', 404);
                }
                respond(getCardById($pdo, $action));
            }

            if (!is_array($body)) {
                errorResponse('Invalid card data', 400);
            }
            if (empty($body['userId']) || empty($body['cardNumber']) || empty($body['expiry'])) {
                errorResponse('userId, cardNumber, and expiry are required to create a card', 400);
            }
            respond(createCard($pdo, $body), 201);
        }

        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteCard($pdo, $action)) {
                errorResponse('Card not found', 404);
            }
            respond(['success' => true]);
        }

        errorResponse('Method not allowed', 405);
        break;

    case 'notifications':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            respond(getNotifications($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'read') {
            $body = requestBody();
            $notificationId = trim($body['id'] ?? '');
            if (!$notificationId) {
                errorResponse('Notification id is required', 400);
            }
            if (!markNotificationRead($pdo, $notificationId)) {
                errorResponse('Notification not found', 404);
            }
            respond(['success' => true]);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'user-settings':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $userId = $_GET['userId'] ?? null;
            if (!$userId) {
                errorResponse('Missing userId query parameter', 400);
            }
            respond(getUserSettings($pdo, $userId));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $userId = trim($body['userId'] ?? '');
            if (!$userId) {
                errorResponse('Missing userId', 400);
            }
            $settings = $body['settings'] ?? [];
            if (!is_array($settings)) {
                errorResponse('Settings must be an object', 400);
            }
            respond(updateUserSettings($pdo, $userId, $settings));
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'platform-settings':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getPlatformSettings($pdo));
        break;

    case 'offices':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $office = fetchOne($pdo, 'SELECT id, name, manager_id AS managerId FROM offices WHERE id = :id', [':id' => $action]);
                if (!$office) {
                    errorResponse('Office not found', 404);
                }
                respond($office);
            }
            respond(getOffices($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $name = trim($body['name'] ?? '');
            $managerId = trim($body['managerId'] ?? '');
            if (!$name || !$managerId) {
                errorResponse('Office name and managerId are required', 400);
            }
            respond(createOffice($pdo, $name, $managerId), 201);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'teams':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $team = fetchOne($pdo, 'SELECT id, office_id AS officeId, leader_id AS leaderId, name, max_size AS maxSize FROM teams WHERE id = :id', [':id' => $action]);
                if (!$team) {
                    errorResponse('Team not found', 404);
                }
                respond($team);
            }
            respond(getTeams($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $officeId = trim($body['officeId'] ?? '');
            $leaderId = trim($body['leaderId'] ?? '');
            $name = trim($body['name'] ?? '');
            $maxSize = intval($body['maxSize'] ?? 8);
            if (!$officeId || !$leaderId || !$name) {
                errorResponse('officeId, leaderId, and name are required', 400);
            }
            respond(createTeam($pdo, $officeId, $leaderId, $name, $maxSize), 201);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'leads':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $lead = fetchOne($pdo, 'SELECT id, name, first_name AS firstName, last_name AS lastName, phone, email, country, country_code AS countryCode, stage, comment, assigned_to_office AS assignedToOffice, assigned_to_team AS assignedToTeam, assigned_to_agent AS assignedToAgent, assigned_by AS assignedBy, funnel, affiliate, last_comment_date AS lastCommentDate, registered_date AS registeredDate, comment_history_json, is_online AS isOnline, client_password AS clientPassword, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, status FROM leads WHERE id = :id', [':id' => $action]);
                if (!$lead) {
                    errorResponse('Lead not found', 404);
                }
                $lead['commentHistory'] = json_decode($lead['comment_history_json'], true) ?: [];
                $lead['chatMessages'] = json_decode($lead['chat_messages_json'], true) ?: [];
                $lead['depositRecord'] = json_decode($lead['deposit_record_json'], true);
                $lead['withdrawalRecord'] = json_decode($lead['withdrawal_record_json'], true);
                $lead['activityRecord'] = json_decode($lead['activity_record_json'], true);
                unset($lead['comment_history_json'], $lead['chat_messages_json'], $lead['deposit_record_json'], $lead['withdrawal_record_json'], $lead['activity_record_json']);
                respond($lead);
            }
            respond(getLeads($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action === 'bulk-import') {
                $leads = $body['leads'] ?? [];
                if (!is_array($leads) || empty($leads)) {
                    errorResponse('leads array is required', 400);
                }
                $created = [];
                foreach ($leads as $leadData) {
                    if (!empty($leadData['email']) || !empty($leadData['phone'])) {
                        $created[] = createLead($pdo, $leadData);
                    }
                }
                respond(['success' => true, 'created' => count($created), 'leads' => $created], 201);
            }
            if ($action === 'bulk-assign') {
                $leadIds = $body['leadIds'] ?? [];
                $agentId = $body['agentId'] ?? '';
                $officeId = $body['officeId'] ?? '';
                $teamId = $body['teamId'] ?? '';
                if (!is_array($leadIds) || empty($leadIds) || !$agentId) {
                    errorResponse('leadIds and agentId are required', 400);
                }
                foreach ($leadIds as $lid) {
                    $updates = ['assignedToAgent' => $agentId];
                    if ($officeId) $updates['assignedToOffice'] = $officeId;
                    if ($teamId) $updates['assignedToTeam'] = $teamId;
                    updateLead($pdo, $lid, $updates);
                }
                respond(['success' => true, 'assigned' => count($leadIds)]);
            }
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid lead data', 400);
                }
                if (!updateLead($pdo, $action, $body)) {
                    errorResponse('Lead not found or invalid data', 404);
                }
                $lead = fetchOne($pdo, 'SELECT id, name, first_name AS firstName, last_name AS lastName, phone, email, country, country_code AS countryCode, stage, comment, assigned_to_office AS assignedToOffice, assigned_to_team AS assignedToTeam, assigned_to_agent AS assignedToAgent, assigned_by AS assignedBy, funnel, affiliate, last_comment_date AS lastCommentDate, registered_date AS registeredDate, comment_history_json, is_online AS isOnline, client_password AS clientPassword, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, status FROM leads WHERE id = :id', [':id' => $action]);
                $lead['commentHistory'] = json_decode($lead['comment_history_json'], true) ?: [];
                $lead['chatMessages'] = json_decode($lead['chat_messages_json'], true) ?: [];
                $lead['depositRecord'] = json_decode($lead['deposit_record_json'], true);
                $lead['withdrawalRecord'] = json_decode($lead['withdrawal_record_json'], true);
                $lead['activityRecord'] = json_decode($lead['activity_record_json'], true);
                unset($lead['comment_history_json'], $lead['chat_messages_json'], $lead['deposit_record_json'], $lead['withdrawal_record_json'], $lead['activity_record_json']);
                respond($lead);
            }
            if (!is_array($body)) {
                errorResponse('Invalid lead data', 400);
            }
            respond(createLead($pdo, $body), 201);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'auth':
        if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$email || !$password) {
                errorResponse('Email and password are required', 400);
            }

            $user = getUserByEmail($pdo, $email);
            if (!$user || $user['password'] !== $password) {
                errorResponse('Invalid email or password', 401);
            }

            unset($user['password']);
            respond($user);
        }

        if ($action === 'register' && $_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $name = trim($body['name'] ?? '');
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$name || !$email || !$password) {
                errorResponse('Name, email, and password are required', 400);
            }

            $existing = getUserByEmail($pdo, $email);
            if ($existing) {
                errorResponse('That email is already registered.', 409);
            }

            $user = createUser($pdo, $name, $email, $password);
            unset($user['password']);
            respond($user, 201);
        }

        errorResponse('Auth endpoint not found', 404);
        break;

    case 'card-request':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        if (!$userId) {
            errorResponse('userId is required', 400);
        }
        $cardDetails = $body['cardDetails'] ?? [];
        if (!is_array($cardDetails)) {
            errorResponse('cardDetails must be an object', 400);
        }
        respond(['cards' => addCardRequest($pdo, $userId, $cardDetails)]);
        break;

    case 'deposit':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $asset = trim($body['asset'] ?? '');
        $amount = floatval($body['amount'] ?? 0);
        if (!$userId || !$asset || $amount <= 0) {
            errorResponse('userId, asset, and amount are required', 400);
        }
        $fee = trim($body['fee'] ?? '0');
        $transactions = addTransaction($pdo, $userId, $asset, $amount, 'Deposit', $fee, 'Completed');
        respond(['success' => true, 'transactions' => $transactions]);
        break;

    case 'withdraw':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $asset = trim($body['asset'] ?? '');
        $amount = floatval($body['amount'] ?? 0);
        if (!$userId || !$asset || $amount <= 0) {
            errorResponse('userId, asset, and amount are required', 400);
        }
        $fee = trim($body['fee'] ?? '0');
        $address = trim($body['address'] ?? '');
        $transactions = addTransaction($pdo, $userId, $asset, $amount, 'Withdrawal', $fee, 'Pending', $address);
        respond(['success' => true, 'transactions' => $transactions]);
        break;

    case 'change-password':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $currentPassword = $body['currentPassword'] ?? '';
        $newPassword = $body['newPassword'] ?? '';
        if (!$userId || !$currentPassword || !$newPassword) {
            errorResponse('userId, currentPassword, and newPassword are required', 400);
        }
        if (!updateUserPassword($pdo, $userId, $currentPassword, $newPassword)) {
            errorResponse('Invalid current password or user not found', 400);
        }
        respond(['success' => true]);
        break;

    default:
        errorResponse('Endpoint not found', 404);
}
