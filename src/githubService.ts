import axios from 'axios';

export class GitHubService {
    private baseUrl = 'https://api.github.com';

    async getRepositoryMetrics(owner: string, repo: string, token: string) {
        try {
            const response = await axios.get(
                `${this.baseUrl}/repos/${owner}/${repo}`,
                {
                    headers: {
                        'Authorization': `token ${token}`,
                        'Accept': 'application/vnd.github.v3+json'
                    }
                }
            );
            return response.data;
        } catch (error) {
            throw new Error(`Failed to fetch GitHub metrics: ${error}`);
        }
    }
}